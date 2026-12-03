"""Monotonic deadlines for optional network work in the autonomous pipeline."""

import os
import time


class RuntimeBudgetExpired(RuntimeError):
    pass


class RuntimeBudget:
    def __init__(self, deadline: float):
        self.deadline = deadline

    @classmethod
    def from_environment(cls):
        return cls(time.monotonic() + max(0, int(os.getenv("CAPAGRAPH_MAX_RUNTIME_SEC", "2100"))))

    def remaining(self) -> float:
        return max(0.0, self.deadline - time.monotonic())

    def timeout(self, maximum: float) -> float:
        remaining = self.remaining()
        if remaining <= 0:
            raise RuntimeBudgetExpired()
        return min(maximum, remaining)

    def sleep(self, seconds: float) -> None:
        if self.timeout(seconds) < seconds:
            raise RuntimeBudgetExpired()
        time.sleep(seconds)
        self.timeout(float("inf"))


def read_response(response, limit: int, budget: RuntimeBudget | None) -> bytes:
    """Check the deadline between reads, including for slowly streamed responses."""
    if budget is None:
        return response.read(limit)
    chunks = bytearray()
    while len(chunks) < limit:
        budget.timeout(float("inf"))
        chunk = response.read1(min(65_536, limit - len(chunks)))
        if not chunk:
            break
        chunks.extend(chunk)
    return bytes(chunks)
