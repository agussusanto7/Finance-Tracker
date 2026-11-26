import 'dart:io';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:supabase_flutter/supabase_flutter.dart' hide User;
import 'package:flutter/foundation.dart';
import '../models/transaction_model.dart';

class FirebaseService {
  static final FirebaseService instance = FirebaseService._init();
  FirebaseService._init();

  final FirebaseFirestore _firestore = FirebaseFirestore.instance;
  final FirebaseAuth _auth = FirebaseAuth.instance;

  // Instance Supabase Storage
  final _supabaseStorage = Supabase.instance.client.storage;

  // Mendapatkan UID pengguna yang sedang login
  String? get currentUserId => _auth.currentUser?.uid;

  // Referensi ke koleksi transaksi milik user
  CollectionReference<Map<String, dynamic>>? get _userTransactions {
    final uid = currentUserId;
    if (uid == null) return null;
    return _firestore.collection('users').doc(uid).collection('transactions');
  }

  CollectionReference<Map<String, dynamic>>? get _userBudgets {
    final uid = currentUserId;
    if (uid == null) return null;
    return _firestore.collection('users').doc(uid).collection('budgets');
  }

  // ==== USER METHODS ====

  Future<void> saveUserToFirestore(User firebaseUser, String? name) async {
    try {
      await _firestore.collection('users').doc(firebaseUser.uid).set({
        'email': firebaseUser.email,
        'name': name ?? firebaseUser.displayName ?? '',
        'photoUrl': firebaseUser.photoURL ?? '',
        'lastLogin': FieldValue.serverTimestamp(),
      }, SetOptions(merge: true));
    } catch (e) {
      debugPrint('Error saving user to Firestore: $e');
    }
  }

  // ==== TRANSACTION METHODS ====

  List<TransactionModel> _parseTransactionSnapshot(
    QuerySnapshot<Map<String, dynamic>> snapshot,
  ) {
    final list = <TransactionModel>[];
    for (final doc in snapshot.docs) {
      try {
        list.add(TransactionModel.fromMap(doc.data(), doc.id));
      } catch (e) {
        debugPrint('Skipping invalid transaction doc ${doc.id}: $e');
      }
    }
    list.sort((a, b) => b.date.compareTo(a.date));
    return list;
  }

  Stream<List<TransactionModel>> watchTransactions(String uid) {
    return _firestore
        .collection('users')
        .doc(uid)
        .collection('transactions')
        .snapshots()
        .map(_parseTransactionSnapshot);
  }

  Future<void> createTransaction(TransactionModel transaction) async {
    final collection = _userTransactions;
    if (collection == null) {
      throw StateError('Pengguna belum login ke Firebase.');
    }

    // Jika ada gambar (path lokal), upload dulu ke Storage
    String? finalImagePath = transaction.imagePath;
    if (finalImagePath != null && !finalImagePath.startsWith('http')) {
      finalImagePath = await uploadReceiptImage(finalImagePath);
    }

    final String prefix = transaction.type == TransactionType.income
        ? 'pemasukan'
        : 'pengeluaran';
    final String customDocId = '${prefix}_${collection.doc().id}';
    final newDoc = collection.doc(customDocId);

    final data = transaction.copyWith(id: newDoc.id).toMap();
    // Paksa update image_path (karena copyWith mengabaikan nilai null)
    data['image_path'] = finalImagePath;

    await newDoc.set(data);
  }

  Future<void> updateTransaction(TransactionModel transaction) async {
    final collection = _userTransactions;
    if (collection == null || transaction.id == null) return;

    String? finalImagePath = transaction.imagePath;
    if (finalImagePath != null && !finalImagePath.startsWith('http')) {
      finalImagePath = await uploadReceiptImage(finalImagePath);
    }

    final data = transaction.toMap();
    data['image_path'] = finalImagePath;

    await collection.doc(transaction.id).update(data);
  }

  Future<void> deleteTransaction(String id) async {
    final collection = _userTransactions;
    if (collection == null) return;
    await collection.doc(id).delete();
  }

  Future<List<TransactionModel>> getAllTransactions() async {
    final collection = _userTransactions;
    if (collection == null) return [];

    final snapshot = await collection.get();
    return _parseTransactionSnapshot(snapshot);
  }

  Future<double> getTotalBalance() async {
    final transactions = await getAllTransactions();
    double balance = 0;
    for (var t in transactions) {
      if (t.type == TransactionType.income) {
        balance += t.amount;
      } else {
        balance -= t.amount;
      }
    }
    return balance;
  }

  Future<double> getExpenseByCategory(String category, DateTime month) async {
    final transactions = await getAllTransactions();

    final startOfMonth = DateTime(month.year, month.month, 1);
    final endOfMonth = DateTime(month.year, month.month + 1, 0, 23, 59, 59);

    double total = 0.0;
    for (var t in transactions) {
      if (t.type == TransactionType.expense &&
          t.category == category &&
          !t.date.isBefore(startOfMonth) &&
          !t.date.isAfter(endOfMonth)) {
        total += t.amount;
      }
    }
    return total;
  }

  // ==== BUDGET METHODS ====

  Future<void> saveBudget(
    Map<String, dynamic> budgetMap,
    String category,
  ) async {
    final collection = _userBudgets;
    if (collection == null) return;
    await collection.doc(category).set(budgetMap);
  }

  Future<void> deleteBudget(String category) async {
    final collection = _userBudgets;
    if (collection == null) return;
    await collection.doc(category).delete();
  }

  Future<List<Map<String, dynamic>>> getAllBudgets() async {
    final collection = _userBudgets;
    if (collection == null) return [];

    final snapshot = await collection.get();
    return snapshot.docs.map((doc) => doc.data()).toList();
  }

  // ==== STORAGE METHODS (Menggunakan Supabase Storage) ====

  Future<String?> uploadReceiptImage(String localPath) async {
    final uid = currentUserId;
    if (uid == null) return null;

    try {
      final file = File(localPath);
      if (!await file.exists()) return null;

      final fileName = 'receipt_${DateTime.now().millisecondsSinceEpoch}.jpg';
      final storagePath = '$uid/receipts/$fileName';

      await _supabaseStorage.from('receipts').upload(storagePath, file);
      final publicUrl = _supabaseStorage
          .from('receipts')
          .getPublicUrl(storagePath);
      return publicUrl;
    } catch (e) {
      debugPrint('Error uploading receipt image to Supabase: $e');
      return null;
    }
  }

  Future<String?> uploadProfileImage(String localPath) async {
    final uid = currentUserId;
    if (uid == null) return null;

    try {
      final file = File(localPath);
      if (!await file.exists()) return null;

      final fileName = 'profile_$uid.jpg';

      await _supabaseStorage
          .from('profiles')
          .upload(fileName, file, fileOptions: const FileOptions(upsert: true));

      final publicUrl =
          '${_supabaseStorage.from('profiles').getPublicUrl(fileName)}?t=${DateTime.now().millisecondsSinceEpoch}';

      await _auth.currentUser?.updatePhotoURL(publicUrl);
      await _firestore.collection('users').doc(uid).set({
        'photoUrl': publicUrl,
      }, SetOptions(merge: true));

      return publicUrl;
    } catch (e) {
      debugPrint('Error uploading profile image to Supabase: $e');
      return null;
    }
  }
}
