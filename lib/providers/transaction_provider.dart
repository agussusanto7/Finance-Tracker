import 'dart:async';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/material.dart';
import '../models/transaction_model.dart';
import '../services/firebase_service.dart';

class TransactionProvider with ChangeNotifier {
  List<TransactionModel> _transactions = [];
  bool _isLoading = false;
  double _totalBalance = 0.0;
  String? _errorMessage;
  String? _activeUid;

  StreamSubscription<User?>? _authSub;
  StreamSubscription<List<TransactionModel>>? _txSub;

  List<TransactionModel> get transactions => _transactions;
  bool get isLoading => _isLoading;
  double get totalBalance => _totalBalance;
  String? get errorMessage => _errorMessage;

  TransactionProvider({bool autoInit = true}) {
    if (autoInit) {
      Future.microtask(_bindAuthListener);
    }
  }

  @visibleForTesting
  void setTransactionsForTest(List<TransactionModel> items) {
    _transactions = List<TransactionModel>.from(items);
    _totalBalance = items.fold<double>(
      0.0,
      (sum, t) =>
          t.type == TransactionType.income ? sum + t.amount : sum - t.amount,
    );
    _isLoading = false;
    _errorMessage = null;
    notifyListeners();
  }

  void _bindAuthListener() {
    try {
      _authSub = FirebaseAuth.instance.authStateChanges().listen((user) {
        if (user == null) {
          _txSub?.cancel();
          _txSub = null;
          _activeUid = null;
          _transactions = [];
          _totalBalance = 0.0;
          _errorMessage = null;
          _isLoading = false;
          notifyListeners();
        } else if (user.uid != _activeUid || _txSub == null) {
          _subscribeToUserTransactions(user.uid);
        }
      });
    } catch (e) {
      debugPrint('Error binding auth listener in TransactionProvider: $e');
    }
  }

  void _subscribeToUserTransactions(String uid) {
    _txSub?.cancel();
    _activeUid = uid;
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();

    _txSub = FirebaseService.instance.watchTransactions(uid).listen(
      (items) {
        _transactions = items;
        _totalBalance = _computeBalance(items);
        _isLoading = false;
        _errorMessage = null;
        notifyListeners();
      },
      onError: (Object error) {
        _isLoading = false;
        _errorMessage = _formatFirestoreError(error);
        debugPrint('Error watching transactions: $error');
        notifyListeners();
      },
    );
  }

  double _computeBalance(List<TransactionModel> items) {
    double balance = 0.0;
    for (final t in items) {
      if (t.type == TransactionType.income) {
        balance += t.amount;
      } else {
        balance -= t.amount;
      }
    }
    return balance;
  }

  String _formatFirestoreError(Object error) {
    final msg = error.toString();
    if (msg.contains('permission-denied')) {
      return 'Akses Firestore ditolak (PERMISSION_DENIED). Periksa Security Rules di Firebase Console agar user yang login bisa membaca datanya.';
    }
    return 'Gagal memuat transaksi dari server: $msg';
  }

  Future<void> loadTransactions() async {
    final uid = FirebaseService.instance.currentUserId;
    if (uid == null) {
      _transactions = [];
      _totalBalance = 0.0;
      _errorMessage = null;
      _isLoading = false;
      notifyListeners();
      return;
    }

    _isLoading = true;
    _errorMessage = null;
    notifyListeners();

    try {
      final items = await FirebaseService.instance.getAllTransactions();
      _transactions = items;
      _totalBalance = _computeBalance(items);
      _errorMessage = null;
      _isLoading = false;
      notifyListeners();

      // Pastikan stream real-time aktif untuk UID ini (misal baru login/reconnect)
      if (_activeUid != uid || _txSub == null) {
        _subscribeToUserTransactions(uid);
      }
    } catch (e) {
      _isLoading = false;
      _errorMessage = _formatFirestoreError(e);
      notifyListeners();
      debugPrint('Error loading transactions: $e');
    }
  }

  Future<void> loadTotalBalance() async {
    _totalBalance = _computeBalance(_transactions);
    notifyListeners();
  }

  Future<void> addTransaction(TransactionModel transaction) async {
    try {
      await FirebaseService.instance.createTransaction(transaction);
      if (_txSub == null) {
        await loadTransactions();
      }
    } catch (e) {
      debugPrint('Error adding transaction: $e');
      rethrow;
    }
  }

  Future<void> updateTransaction(TransactionModel transaction) async {
    try {
      await FirebaseService.instance.updateTransaction(transaction);
      if (_txSub == null) {
        await loadTransactions();
      }
    } catch (e) {
      debugPrint('Error updating transaction: $e');
      rethrow;
    }
  }

  Future<void> deleteTransaction(String id) async {
    try {
      await FirebaseService.instance.deleteTransaction(id);
      if (_txSub == null) {
        await loadTransactions();
      }
    } catch (e) {
      debugPrint('Error deleting transaction: $e');
      rethrow;
    }
  }

  // --- Synchronous In-Memory Helper Methods (Tanpa FutureBuilder rebuild loop) ---

  List<TransactionModel> getRecentTransactionsSync(int limit) {
    final list = List<TransactionModel>.from(_transactions)
      ..sort((a, b) => b.date.compareTo(a.date));
    return list.take(limit).toList();
  }

  List<TransactionModel> getTransactionsByDateRangeSync(
    DateTime start,
    DateTime end,
  ) {
    return _transactions.where((t) {
      return !t.date.isBefore(start) && !t.date.isAfter(end);
    }).toList()
      ..sort((a, b) => b.date.compareTo(a.date));
  }

  double getTotalIncomeByMonthSync(DateTime month) {
    final startOfMonth = DateTime(month.year, month.month, 1);
    final endOfMonth = DateTime(month.year, month.month + 1, 0, 23, 59, 59);
    double total = 0;
    for (final t in _transactions) {
      if (t.type == TransactionType.income &&
          !t.date.isBefore(startOfMonth) &&
          !t.date.isAfter(endOfMonth)) {
        total += t.amount;
      }
    }
    return total;
  }

  double getTotalExpenseByMonthSync(DateTime month) {
    final startOfMonth = DateTime(month.year, month.month, 1);
    final endOfMonth = DateTime(month.year, month.month + 1, 0, 23, 59, 59);
    double total = 0;
    for (final t in _transactions) {
      if (t.type == TransactionType.expense &&
          !t.date.isBefore(startOfMonth) &&
          !t.date.isAfter(endOfMonth)) {
        total += t.amount;
      }
    }
    return total;
  }

  Map<String, double> getExpensesByCategorySync(DateTime month) {
    final startOfMonth = DateTime(month.year, month.month, 1);
    final endOfMonth = DateTime(month.year, month.month + 1, 0, 23, 59, 59);
    final Map<String, double> result = {};
    for (final t in _transactions) {
      if (t.type == TransactionType.expense &&
          !t.date.isBefore(startOfMonth) &&
          !t.date.isAfter(endOfMonth)) {
        result[t.category] = (result[t.category] ?? 0) + t.amount;
      }
    }
    return result;
  }

  double getExpenseByCategorySync(String category, DateTime month) {
    final startOfMonth = DateTime(month.year, month.month, 1);
    final endOfMonth = DateTime(month.year, month.month + 1, 0, 23, 59, 59);
    double total = 0.0;
    for (final t in _transactions) {
      if (t.type == TransactionType.expense &&
          t.category == category &&
          !t.date.isBefore(startOfMonth) &&
          !t.date.isAfter(endOfMonth)) {
        total += t.amount;
      }
    }
    return total;
  }

  // --- Backward-Compatible Async Wrappers ---

  Future<List<TransactionModel>> getRecentTransactions(int limit) async =>
      getRecentTransactionsSync(limit);

  Future<List<TransactionModel>> getTransactionsByDateRange(
    DateTime start,
    DateTime end,
  ) async =>
      getTransactionsByDateRangeSync(start, end);

  Future<List<TransactionModel>> getTransactionsByType(
    TransactionType type,
  ) async {
    return _transactions.where((t) => t.type == type).toList()
      ..sort((a, b) => b.date.compareTo(a.date));
  }

  Future<double> getTotalIncomeByMonth(DateTime month) async =>
      getTotalIncomeByMonthSync(month);

  Future<double> getTotalExpenseByMonth(DateTime month) async =>
      getTotalExpenseByMonthSync(month);

  Future<Map<String, double>> getExpensesByCategory(DateTime month) async =>
      getExpensesByCategorySync(month);

  Future<List<TransactionModel>> getTransactionsWithImages(
    DateTime? startDate,
    DateTime? endDate,
  ) async {
    var withImages = _transactions
        .where((t) => t.imagePath != null && t.imagePath!.isNotEmpty)
        .toList();

    if (startDate != null && endDate != null) {
      withImages = withImages.where((t) {
        return !t.date.isBefore(startDate) && !t.date.isAfter(endDate);
      }).toList();
    }

    withImages.sort((a, b) => b.date.compareTo(a.date));
    return withImages;
  }

  @override
  void dispose() {
    _authSub?.cancel();
    _txSub?.cancel();
    super.dispose();
  }
}
