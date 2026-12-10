"""No-secret PyAirbyte smoke test using Airbyte's synthetic source."""

from __future__ import annotations

import sys

import airbyte as ab


def main() -> int:
    # Synthetic data only: no API keys, customer information, or production
    # destinations are used by this check.
    source = ab.get_source(
        "source-faker",
        config={"count": 5},
        install_if_missing=True,
    )
    source.check()
    source.select_all_streams()
    result = source.read()

    counts: dict[str, int] = {}
    for stream_name, records in result.streams.items():
        counts[stream_name] = sum(1 for _ in records)

    total = sum(counts.values())
    if total < 1:
        print("PyAirbyte smoke test failed: synthetic source returned no records.")
        return 1

    # Print counts only. Never log record payloads.
    print(f"PyAirbyte {ab.__version__ if hasattr(ab, '__version__') else 'installed'}")
    print(f"Streams read: {len(counts)}")
    print(f"Synthetic records read: {total}")
    for stream_name, count in sorted(counts.items()):
        print(f"- {stream_name}: {count}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
