import 'package:intl/intl.dart';

class TransactionModel {
  final String? id;
  final double amount;
  final TransactionType type;
  final String category;
  final DateTime date;
  final String? note;
  final String? imagePath;
  final DateTime createdAt;

  TransactionModel({
    this.id,
    required this.amount,
    required this.type,
    required this.category,
    required this.date,
    this.note,
    this.imagePath,
    DateTime? createdAt,
  }) : createdAt = createdAt ?? DateTime.now();

  static DateTime parseFlexibleDate(dynamic value, {DateTime? fallback}) {
    if (value is DateTime) return value;
    if (value is int) return DateTime.fromMillisecondsSinceEpoch(value);
    if (value is String) {
      final trimmed = value.trim();
      if (trimmed.isNotEmpty) {
        final parsed = DateTime.tryParse(trimmed) ??
            DateTime.tryParse(trimmed.replaceFirst(' ', 'T'));
        if (parsed != null) return parsed;
      }
    }
    if (value != null) {
      try {
        final dynamic converted = (value as dynamic).toDate();
        if (converted is DateTime) return converted;
      } catch (_) {}
    }
    return fallback ?? DateTime.now();
  }

  static double parseFlexibleAmount(dynamic value) {
    if (value is num) return value.toDouble();
    if (value is String) {
      final cleaned = value.replaceAll(RegExp(r'[^0-9.-]'), '');
      return double.tryParse(cleaned) ?? 0.0;
    }
    return 0.0;
  }

  // Convert to Map for Firestore
  Map<String, dynamic> toMap() {
    return {
      'id': id,
      'amount': amount,
      'type': type == TransactionType.income ? 'pemasukan' : 'pengeluaran',
      'category': category,
      // Merapikan tanggal agar enak dilihat di database (tanpa huruf T dan milidetik)
      'date': DateFormat('yyyy-MM-dd HH:mm:ss').format(date),
      'note': note,
      'image_path': imagePath,
      'created_at': DateFormat('yyyy-MM-dd HH:mm:ss').format(createdAt),
    };
  }

  // Create from Map (Firestore)
  factory TransactionModel.fromMap(Map<String, dynamic> map, [String? docId]) {
    final rawType = (map['type'] ?? '').toString().toLowerCase().trim();
    final txType = (rawType == 'pemasukan' || rawType == 'income')
        ? TransactionType.income
        : TransactionType.expense;
    final parsedDate = parseFlexibleDate(map['date']);
    final parsedCreatedAt = map['created_at'] != null
        ? parseFlexibleDate(map['created_at'], fallback: parsedDate)
        : parsedDate;
    final rawCategory = map['category']?.toString().trim();

    return TransactionModel(
      id: docId ?? map['id']?.toString(),
      amount: parseFlexibleAmount(map['amount']),
      type: txType,
      category: (rawCategory != null && rawCategory.isNotEmpty)
          ? rawCategory
          : 'Lainnya',
      date: parsedDate,
      note: map['note']?.toString(),
      imagePath: map['image_path']?.toString(),
      createdAt: parsedCreatedAt,
    );
  }

  // Copy with method
  TransactionModel copyWith({
    String? id,
    double? amount,
    TransactionType? type,
    String? category,
    DateTime? date,
    String? note,
    String? imagePath,
    DateTime? createdAt,
  }) {
    return TransactionModel(
      id: id ?? this.id,
      amount: amount ?? this.amount,
      type: type ?? this.type,
      category: category ?? this.category,
      date: date ?? this.date,
      note: note ?? this.note,
      imagePath: imagePath ?? this.imagePath,
      createdAt: createdAt ?? this.createdAt,
    );
  }
}

enum TransactionType {
  income,
  expense,
}

extension TransactionTypeExtension on TransactionType {
  String get displayName {
    switch (this) {
      case TransactionType.income:
        return 'Pemasukan';
      case TransactionType.expense:
        return 'Pengeluaran';
    }
  }
}
