"""Summarize expenses from a CSV file by category using Python's standard library."""

from __future__ import annotations

import argparse
import csv
from collections import defaultdict
from decimal import Decimal, InvalidOperation
from pathlib import Path
import sys
from typing import Any


def summarize_expenses(
    rows: list[dict[str, str]], category_filter: str | None = None
) -> dict[str, Any]:
    """Aggregate valid expense rows by normalized category and collect row warnings."""
    totals: dict[str, Decimal] = defaultdict(lambda: Decimal("0.00"))
    counts: dict[str, int] = defaultdict(int)
    warnings: list[str] = []
    grand_total = Decimal("0.00")
    normalized_filter = category_filter.strip().title() if category_filter else None

    for index, row in enumerate(rows, start=2):
        raw_category = (row.get("category") or "").strip()
        raw_amount = (row.get("amount") or "").strip()

        if not raw_category:
            warnings.append(f"Row {index}: skipped because category is blank.")
            continue

        category = raw_category.title()
        if normalized_filter and category != normalized_filter:
            continue

        try:
            amount = Decimal(raw_amount)
        except InvalidOperation:
            warnings.append(f"Row {index}: skipped invalid amount '{raw_amount}'.")
            continue

        if amount < Decimal("0"):
            warnings.append(f"Row {index}: skipped negative amount '{raw_amount}'.")
            continue

        totals[category] += amount
        counts[category] += 1
        grand_total += amount

    ranked = sorted(totals.items(), key=lambda item: item[1], reverse=True)
    categories = [
        {
            "category": cat,
            "count": counts[cat],
            "total": total.quantize(Decimal("0.01")),
            "percent": float((total / grand_total * 100) if grand_total > 0 else 0),
        }
        for cat, total in ranked
    ]

    return {
        "grand_total": grand_total.quantize(Decimal("0.01")),
        "top_category": categories[0]["category"] if categories else None,
        "categories": categories,
        "warnings": warnings,
    }


def format_report(summary: dict[str, Any]) -> str:
    """Format a summary dictionary into a readable plain-text table."""
    lines = ["Expense Summary", "=" * 46]
    if not summary["categories"]:
        lines.append("No matching valid expenses found.")
    else:
        lines.append(f"{'Category':<16}{'Items':>6}{'Total':>12}{'Share':>10}")
        lines.append("-" * 46)
        for entry in summary["categories"]:
            lines.append(
                f"{entry['category']:<16}{entry['count']:>6}"
                f"{('$' + str(entry['total'])):>12}{entry['percent']:>9.1f}%"
            )
        lines.append("-" * 46)
        lines.append(f"Grand Total:  ${summary['grand_total']}")
        lines.append(f"Top Category: {summary['top_category']}")

    if summary["warnings"]:
        lines.append("")
        lines.append("Warnings:")
        for warning in summary["warnings"]:
            lines.append(f"  - {warning}")

    return "\n".join(lines)


def load_csv(path: Path) -> list[dict[str, str]]:
    with path.open("r", encoding="utf-8", newline="") as handle:
        return list(csv.DictReader(handle))


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Summarize expenses from a CSV file by category."
    )
    parser.add_argument("csv_file", type=Path, help="Path to the expenses CSV file")
    parser.add_argument("--category", help="Filter report to one category (optional)")
    args = parser.parse_args(argv)

    if not args.csv_file.exists():
        print(f"Error: file not found: {args.csv_file}", file=sys.stderr)
        return 1

    rows = load_csv(args.csv_file)
    summary = summarize_expenses(rows, category_filter=args.category)
    print(format_report(summary))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
