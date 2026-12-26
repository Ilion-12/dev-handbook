from decimal import Decimal
import unittest

from expense_summary import format_report, summarize_expenses


class TestExpenseSummary(unittest.TestCase):
    def test_totals_and_normalizes_categories(self) -> None:
        rows = [
            {"date": "2026-10-01", "category": "Food", "description": "Lunch", "amount": "6.50"},
            {"date": "2026-10-02", "category": " food ", "description": "Coffee", "amount": "3.50"},
            {"date": "2026-10-03", "category": "Books", "description": "Guide", "amount": "20.00"},
        ]
        summary = summarize_expenses(rows)
        self.assertEqual(summary["grand_total"], Decimal("30.00"))
        self.assertEqual(summary["top_category"], "Books")
        self.assertEqual(len(summary["categories"]), 2)
        self.assertEqual(summary["warnings"], [])

    def test_skips_invalid_and_negative_rows_with_warnings(self) -> None:
        rows = [
            {"date": "2026-10-01", "category": "Transit", "description": "Bus", "amount": "12.00"},
            {"date": "2026-10-02", "category": "Transit", "description": "Typo", "amount": "twelve"},
            {"date": "2026-10-03", "category": "Food", "description": "Refund", "amount": "-4.00"},
        ]
        summary = summarize_expenses(rows)
        self.assertEqual(summary["grand_total"], Decimal("12.00"))
        self.assertEqual(len(summary["warnings"]), 2)

    def test_category_filter_and_report_formatting(self) -> None:
        rows = [
            {"date": "2026-10-01", "category": "Food", "description": "Lunch", "amount": "10.00"},
            {"date": "2026-10-02", "category": "Books", "description": "Text", "amount": "25.00"},
        ]
        summary = summarize_expenses(rows, category_filter="food")
        self.assertEqual(summary["grand_total"], Decimal("10.00"))
        report = format_report(summary)
        self.assertIn("Grand Total:  $10.00", report)


if __name__ == "__main__":
    unittest.main()
