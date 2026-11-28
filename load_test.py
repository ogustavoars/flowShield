import os
import random
import uuid
from locust import FastHttpUser, between, task


def generate_paysim_payload() -> dict:
    amount = round(random.uniform(10.0, 25000.0), 2)
    old_orig = round(random.uniform(amount, amount + 150000.0), 2)
    return {
        "external_tx_id": f"load_ps_{uuid.uuid4().hex[:16]}",
        "entidade_origem": f"C{random.randint(10000000, 99999999)}",
        "step": random.randint(1, 744),
        "type": random.choice(["TRANSFER", "CASH_OUT", "PAYMENT", "DEBIT"]),
        "amount": amount,
        "oldbalanceOrg": old_orig,
        "newbalanceOrig": round(old_orig - amount, 2),
        "oldbalanceDest": round(random.uniform(0.0, 5000.0), 2),
        "newbalanceDest": round(random.uniform(100.0, 50000.0), 2),
    }


def generate_ieee_payload() -> dict:
    ieee_features = [
        "V258", "V156", "V70", "V91", "V130", "C14", "V294", "C12", "V172", "V281",
        "C1", "V72", "V308", "V149", "V283", "V219", "V147", "V201", "C13", "V64",
    ]
    payload = {
        "external_tx_id": f"load_ie_{uuid.uuid4().hex[:16]}",
        "entidade_origem": f"CARD_{random.randint(100000, 999999)}",
        "amount": round(random.uniform(15.0, 3500.0), 2),
    }
    for feature in ieee_features:
        payload[feature] = None if random.random() < 0.10 else round(random.uniform(0.0, 500.0), 4)
    return payload


class FlowShieldLoadTester(FastHttpUser):
    wait_time = between(0.001, 0.005)

    def on_start(self):
        api_key = os.getenv("FLOWSHIELD_API_KEY", "fs_live_t3mBmOfiyTKPaCqVmP0Whnl-2Nh014xQFGZbgzEic6g")
        self.headers = {"X-API-Key": api_key}

    @task(7)
    def eval_paysim(self):
        payload = generate_paysim_payload()
        self.client.post("/v1/transactions/eval", json=payload, headers=self.headers, name="POST /v1/transactions/eval [PaySim]")

    @task(3)
    def eval_ieee(self):
        payload = generate_ieee_payload()
        self.client.post("/v1/transactions/eval", json=payload, headers=self.headers, name="POST /v1/transactions/eval [IEEE-CIS]")