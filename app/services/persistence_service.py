import asyncio
import hashlib
import uuid
from typing import Any
from sqlalchemy import insert

from app.db.models import RevisaoManual, Transacao
from app.db.session import AsyncSessionLocal

_tx_queue: asyncio.Queue[dict[str, Any]] | None = None
_writer_task: asyncio.Task | None = None


def mask_entity(raw_value: str | None) -> str | None:
    if not raw_value:
        return None
    s = raw_value.strip()
    return "*" * len(s) if len(s) <= 4 else f"{s[:3]}***{s[-2:]}"


def hash_entity(raw_value: str | None) -> str | None:
    if not raw_value:
        return None
    return hashlib.sha256(raw_value.strip().encode("utf-8")).hexdigest()


async def _flush_batch(batch: list[dict[str, Any]]) -> None:
    if not batch:
        return
    try:
        analysis_ids: list[str] = []
        async with AsyncSessionLocal() as session:
            await session.execute(insert(Transacao), batch)
            revisoes = []
            for item in batch:
                if item["decisao"] == "ANALYSIS":
                    revisoes.append({"id": uuid.uuid4(), "transacao_id": item["id"], "status": "PENDENTE"})
                    analysis_ids.append(str(item["id"]))
            if revisoes:
                await session.execute(insert(RevisaoManual), revisoes)
            await session.commit()

        if analysis_ids:
            from app.worker import compute_shap_for_transaction
            for tx_id in analysis_ids:
                compute_shap_for_transaction.delay(tx_id)
    except Exception as e:
        print(f"[PERSISTENCE] Erro ao gravar lote: {e}")


async def _batch_writer_loop() -> None:
    assert _tx_queue is not None
    batch: list[dict[str, Any]] = []
    while True:
        try:
            item = await asyncio.wait_for(_tx_queue.get(), timeout=0.03)
            batch.append(item)
            while len(batch) < 250 and not _tx_queue.empty():
                batch.append(_tx_queue.get_nowait())
            if len(batch) >= 100:
                await _flush_batch(batch)
                batch = []
        except asyncio.TimeoutError:
            if batch:
                await _flush_batch(batch)
                batch = []
        except asyncio.CancelledError:
            while not _tx_queue.empty():
                batch.append(_tx_queue.get_nowait())
            if batch:
                await _flush_batch(batch)
            break


def start_persistence_worker() -> None:
    global _tx_queue, _writer_task
    _tx_queue = asyncio.Queue(maxsize=50000)
    _writer_task = asyncio.create_task(_batch_writer_loop())


async def stop_persistence_worker() -> None:
    global _writer_task
    if _writer_task:
        _writer_task.cancel()
        try:
            await _writer_task
        except asyncio.CancelledError:
            pass
        _writer_task = None


async def persist_evaluated_transaction(tx_data: dict[str, Any]) -> None:
    if _tx_queue is not None:
        try:
            _tx_queue.put_nowait(tx_data)
            return
        except asyncio.QueueFull:
            pass
    await _flush_batch([tx_data])