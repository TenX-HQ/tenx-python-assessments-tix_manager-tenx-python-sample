#!/usr/bin/env python3
"""
Benchmark script for the /api/search endpoint.

Runs all queries in benchmark_queries.json, measures latency,
and fails if p95 exceeds the threshold.

Usage:
    python benchmarks/benchmark_search.py
    BASE_URL=http://localhost:8000 python benchmarks/benchmark_search.py
    P95_THRESHOLD_MS=200 python benchmarks/benchmark_search.py
"""

import json
import os
import statistics
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

BASE_URL = os.environ.get("BASE_URL", "http://localhost:8000").rstrip("/")
P95_THRESHOLD_MS = float(os.environ.get("P95_THRESHOLD_MS", "200"))
WARMUP_RUNS = 2
QUERIES_FILE = Path(__file__).parent / "benchmark_queries.json"


def search(query: str) -> tuple[list, float]:
    url = f"{BASE_URL}/api/search?q={urllib.parse.quote(query)}"
    t0 = time.perf_counter()
    with urllib.request.urlopen(url, timeout=10) as resp:
        data = json.loads(resp.read())
    elapsed_ms = (time.perf_counter() - t0) * 1000
    return data, elapsed_ms


def main():
    queries = json.loads(QUERIES_FILE.read_text())
    print(f"Benchmark: {len(queries)} queries against {BASE_URL}")
    print(f"p95 threshold: {P95_THRESHOLD_MS}ms\n")

    # Warmup
    if queries:
        print(f"Warming up with {WARMUP_RUNS} run(s)...")
        for _ in range(WARMUP_RUNS):
            try:
                search(queries[0]["query"])
            except Exception:
                pass
        print()

    results = []
    failures = []

    for item in queries:
        q = item["query"]
        expect_min = item.get("expect_min_results", 0)
        note = item.get("note", "")
        try:
            data, ms = search(q)
            hit = len(data)
            results.append(ms)
            status = "PASS" if hit >= expect_min else "WARN"
            print(f"  [{status}] {q!r:<30} {ms:7.1f}ms  {hit} result(s)  ({note})")
            if hit < expect_min:
                failures.append(f"Query {q!r} returned {hit} result(s), expected >= {expect_min}")
        except Exception as e:
            print(f"  [ERROR] {q!r:<30} {e}")
            failures.append(f"Query {q!r} raised: {e}")

    if not results:
        print("\nNo results collected — is the server running?")
        sys.exit(1)

    avg_ms = statistics.mean(results)
    p95_ms = sorted(results)[int(len(results) * 0.95)]
    p99_ms = sorted(results)[int(len(results) * 0.99)]

    print(f"\n{'─' * 50}")
    print(f"  Queries run : {len(results)}")
    print(f"  Average     : {avg_ms:.1f}ms")
    print(f"  p95         : {p95_ms:.1f}ms  (threshold: {P95_THRESHOLD_MS}ms)")
    print(f"  p99         : {p99_ms:.1f}ms")
    print(f"{'─' * 50}")

    exit_code = 0

    if p95_ms > P95_THRESHOLD_MS:
        print(f"\n[FAIL] p95 latency {p95_ms:.1f}ms exceeds threshold {P95_THRESHOLD_MS}ms")
        exit_code = 1
    else:
        print(f"\n[PASS] p95 latency {p95_ms:.1f}ms is within threshold")

    if failures:
        print(f"\n[WARN] {len(failures)} result-count warning(s):")
        for f in failures:
            print(f"  - {f}")

    sys.exit(exit_code)


if __name__ == "__main__":
    main()
