from datetime import datetime
from enum import Enum
from pydantic import BaseModel, Field


class TransactionType(str, Enum):
    PAYMENT = "PAYMENT"
    TRANSFER = "TRANSFER"
    CASH_OUT = "CASH_OUT"
    DEBIT = "DEBIT"
    CASH_IN = "CASH_IN"


class PaysimRequest(BaseModel):
    step: int = Field(..., description="Unidade de tempo (1 step = 1 hora)")
    type: TransactionType
    amount: float = Field(..., gt=0, description="O valor deve ser maior que zero")
    oldbalanceOrg: float = Field(..., ge=0, description="Saldo inicial da origem")
    newbalanceOrig: float = Field(..., ge=0, description="Saldo final da origem")
    oldbalanceDest: float = Field(..., ge=0, description="Saldo inicial do destino")
    newbalanceDest: float = Field(..., ge=0, description="Saldo final do destino")


class IeeeRequest(BaseModel):
    V258: float | None = None
    V156: float | None = None
    V70: float | None = None
    V91: float | None = None
    V130: float | None = None
    C14: float | None = None
    V294: float | None = None
    C12: float | None = None
    V172: float | None = None
    V281: float | None = None
    C1: float | None = None
    V72: float | None = None
    V308: float | None = None
    V149: float | None = None
    V283: float | None = None
    V219: float | None = None
    V147: float | None = None
    V201: float | None = None
    C13: float | None = None
    V64: float | None = None


class DecisionResponse(BaseModel):
    decision: str = Field(..., description="'BLOCK' ou 'APPROVE'")
    score: float = Field(..., description="Probabilidade de ser fraude (0.0 a 1.0)")
    processing_time_ms: float = Field(..., description="Tempo gasto na inferência")


class ExpectedLossBreakdown(BaseModel):
    approve: float
    reject: float
    analysis: float


class TransactionEvalResponse(BaseModel):
    transaction_id: str
    external_tx_id: str
    dominio: str
    decisao: str = Field(..., description="APPROVED | REJECTED | ANALYSIS")
    origem_decisao: str = Field(..., description="MODEL_EV | WHITELIST | BLACKLIST")
    fraud_score: float
    expected_loss: ExpectedLossBreakdown
    modelo_versao: str
    latencia_ms: float
    timestamp: datetime