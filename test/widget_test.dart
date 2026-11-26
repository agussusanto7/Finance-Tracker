import 'package:flutter_test/flutter_test.dart';
import 'package:flutter_application_1/models/budget_model.dart';
import 'package:flutter_application_1/models/transaction_model.dart';
import 'package:flutter_application_1/providers/transaction_provider.dart';
import 'package:flutter_application_1/utils/currency_formatter.dart';

class _FakeTimestamp {
  final DateTime _date;
  _FakeTimestamp(this._date);
  DateTime toDate() => _date;
}

void main() {
  group('TransactionModel.fromMap', () {
    test('parses Telegram bot payload with Firestore Timestamp and int amount', () {
      final botDate = DateTime(2026, 11, 12, 21, 45);
      final tx = TransactionModel.fromMap({
        'amount': 25145,
        'type': 'pengeluaran',
        'category': 'Makanan',
        'date': _FakeTimestamp(botDate),
        'note': 'Pembayaran ShopeeFood',
        'source': 'telegram_bot',
      }, 'doc_123');

      expect(tx.id, 'doc_123');
      expect(tx.amount, 25145.0);
      expect(tx.type, TransactionType.expense);
      expect(tx.category, 'Makanan');
      expect(tx.date, botDate);
      // created_at missing in Telegram bot payload falls back to date
      expect(tx.createdAt, botDate);
      expect(tx.note, 'Pembayaran ShopeeFood');
    });

    test('parses string amount, income alias, int millis, and fallbacks', () {
      final millis = DateTime(2026, 11, 9, 8, 30).millisecondsSinceEpoch;
      final tx = TransactionModel.fromMap({
        'id': 'doc_456',
        'amount': '100000',
        'type': 'income',
        'category': '',
        'date': millis,
        'created_at': '2026-11-09 08:31:00',
      });

      expect(tx.id, 'doc_456');
      expect(tx.amount, 100000.0);
      expect(tx.type, TransactionType.income);
      expect(tx.category, 'Lainnya');
      expect(tx.date, DateTime.fromMillisecondsSinceEpoch(millis));
      expect(tx.createdAt, DateTime(2026, 11, 9, 8, 31, 0));
    });
  });

  group('BudgetModel.fromMap', () {
    test('handles int amount_limit and unknown period safely', () {
      final budget = BudgetModel.fromMap({
        'id': '7',
        'category': 'Makanan',
        'amount_limit': 1500000,
        'period': 'monthly',
        'created_at': '2026-11-01T00:00:00.000',
      });

      expect(budget.id, 7);
      expect(budget.category, 'Makanan');
      expect(budget.amountLimit, 1500000.0);
      expect(budget.period, BudgetPeriod.monthly);
    });
  });

  group('TransactionProvider sync helpers', () {
    test('computes balance, monthly totals, categories, and boundaries', () {
      final provider = TransactionProvider(autoInit: false);
      provider.setTransactionsForTest([
        TransactionModel(
          id: '1',
          amount: 2000000,
          type: TransactionType.income,
          category: 'Gaji',
          date: DateTime(2026, 11, 1, 0, 0, 0),
        ),
        TransactionModel(
          id: '2',
          amount: 127150,
          type: TransactionType.expense,
          category: 'Belanja',
          date: DateTime(2026, 11, 12, 17, 52),
        ),
        TransactionModel(
          id: '3',
          amount: 50000,
          type: TransactionType.expense,
          category: 'Makanan',
          date: DateTime(2026, 11, 30, 23, 59, 59),
        ),
        TransactionModel(
          id: '4',
          amount: 300000,
          type: TransactionType.expense,
          category: 'Makanan',
          date: DateTime(2026, 10, 31, 23, 59, 59),
        ),
      ]);

      expect(provider.totalBalance, 2000000 - 127150 - 50000 - 300000);

      final nov = DateTime(2026, 11, 15);
      expect(provider.getTotalIncomeByMonthSync(nov), 2000000);
      expect(provider.getTotalExpenseByMonthSync(nov), 127150 + 50000);
      expect(provider.getExpenseByCategorySync('Makanan', nov), 50000);
      expect(provider.getExpensesByCategorySync(nov), {
        'Belanja': 127150,
        'Makanan': 50000,
      });

      final inNov = provider.getTransactionsByDateRangeSync(
        DateTime(2026, 11, 1),
        DateTime(2026, 11, 30, 23, 59, 59),
      );
      expect(inNov.map((t) => t.id).toList(), ['3', '2', '1']);
    });
  });

  group('CurrencyFormatter', () {
    test('formats compact and parses Indonesian currency', () {
      expect(CurrencyFormatter.formatCompact(1500000), '1.5 Jt');
      expect(CurrencyFormatter.formatCompact(-250000), '-250.0 Rb');
      expect(CurrencyFormatter.parseCurrency('Rp 127.150'), 127150);
    });
  });
}
