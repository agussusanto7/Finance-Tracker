import 'package:flutter/material.dart';
import 'package:firebase_auth/firebase_auth.dart';
import '../models/user_model.dart';
import '../database/database_helper.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../constants/app_constants.dart';
import '../services/firebase_service.dart';

class UserProvider with ChangeNotifier {
  UserModel? _user;
  bool _isLoading = false;

  UserModel? get user => _user;
  bool get isLoading => _isLoading;
  bool get isLoggedIn => _user != null;
  String? get firebaseUid {
    try {
      return FirebaseAuth.instance.currentUser?.uid;
    } catch (_) {
      return null;
    }
  }

  UserProvider({bool autoInit = true}) {
    if (autoInit) {
      Future.microtask(loadUser);
    }
  }

  Future<void> loadUser() async {
    _isLoading = true;
    notifyListeners();

    try {
      _user = await DatabaseHelper.instance.getFirstUser();

      // Sync dengan Firebase jika sedang login
      final firebaseUser = FirebaseAuth.instance.currentUser;
      if (firebaseUser != null) {
        if (_user == null) {
          final fallbackName =
              (firebaseUser.displayName != null &&
                      firebaseUser.displayName!.isNotEmpty)
                  ? firebaseUser.displayName!
                  : (firebaseUser.email?.split('@').first ?? 'Pengguna');
          final newUser = UserModel(
            name: fallbackName,
            photoPath: firebaseUser.photoURL,
          );
          final id = await DatabaseHelper.instance.createUser(newUser);
          _user = newUser.copyWith(id: id);
        } else {
          bool needUpdate = false;
          String newName = _user!.name;
          String? newPhoto = _user!.photoPath;

          if (firebaseUser.displayName != null &&
              firebaseUser.displayName!.isNotEmpty &&
              firebaseUser.displayName != _user!.name) {
            newName = firebaseUser.displayName!;
            needUpdate = true;
          }
          if (firebaseUser.photoURL != null &&
              firebaseUser.photoURL != _user!.photoPath) {
            newPhoto = firebaseUser.photoURL;
            needUpdate = true;
          }

          if (needUpdate) {
            _user = _user!.copyWith(name: newName, photoPath: newPhoto);
            await DatabaseHelper.instance.updateUser(_user!);
          }
        }

        // Update user document di Firestore agar email/name muncul di Console & Bot Telegram
        await FirebaseService.instance
            .saveUserToFirestore(firebaseUser, _user!.name);
      }

      _isLoading = false;
      notifyListeners();
    } catch (e) {
      _isLoading = false;
      notifyListeners();
      debugPrint('Error loading user: $e');
    }
  }

  Future<void> createUser(UserModel user) async {
    try {
      // Pastikan hanya ada 1 profil aktif di SQLite agar ganti akun tidak terbaca akun lama
      final existing = await DatabaseHelper.instance.getFirstUser();
      if (existing != null && existing.id != null) {
        final updated = user.copyWith(id: existing.id);
        await DatabaseHelper.instance.updateUser(updated);
        _user = updated;
      } else {
        final id = await DatabaseHelper.instance.createUser(user);
        _user = user.copyWith(id: id);
      }
      final firebaseUser = FirebaseAuth.instance.currentUser;
      if (firebaseUser != null) {
        await FirebaseService.instance
            .saveUserToFirestore(firebaseUser, _user!.name);
      }
      notifyListeners();
    } catch (e) {
      debugPrint('Error creating user: $e');
    }
  }

  Future<void> updateUser(UserModel user) async {
    try {
      await DatabaseHelper.instance.updateUser(user);
      _user = user;
      final firebaseUser = FirebaseAuth.instance.currentUser;
      if (firebaseUser != null) {
        try {
          if (firebaseUser.displayName != user.name) {
            await firebaseUser.updateDisplayName(user.name);
          }
          await FirebaseService.instance
              .saveUserToFirestore(firebaseUser, user.name);
        } catch (e) {
          debugPrint('Error syncing user profile to Firebase: $e');
        }
      }
      notifyListeners();
    } catch (e) {
      debugPrint('Error updating user: $e');
    }
  }

  Future<void> toggleBalanceHidden() async {
    if (_user != null) {
      final updatedUser = _user!.copyWith(
        balanceHidden: !_user!.balanceHidden,
      );
      await updateUser(updatedUser);
    }
  }

  Future<void> toggleBiometric(bool enabled) async {
    if (_user != null) {
      final updatedUser = _user!.copyWith(
        biometricEnabled: enabled,
      );
      await updateUser(updatedUser);
    }
  }

  Future<void> updatePin(String pin) async {
    if (_user != null) {
      final updatedUser = _user!.copyWith(pin: pin);
      await updateUser(updatedUser);
    }
  }

  Future<void> updatePhoto(String photoPath) async {
    if (_user != null) {
      String finalPath = photoPath;
      // Upload ke Supabase Storage jika itu adalah file lokal
      if (!photoPath.startsWith('http')) {
        try {
          final url = await FirebaseService.instance.uploadProfileImage(photoPath);
          if (url != null) {
            finalPath = url;
          }
        } catch (e) {
          debugPrint('Gagal upload foto ke Supabase: $e');
        }
      }

      final updatedUser = _user!.copyWith(photoPath: finalPath);
      await updateUser(updatedUser);
    }
  }

  Future<void> logout() async {
    _user = null;
    notifyListeners();
  }

  // Shared Preferences helpers
  Future<bool> isOnboarded() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getBool(AppConstants.keyOnboarded) ?? false;
  }

  Future<void> setOnboarded(bool value) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setBool(AppConstants.keyOnboarded, value);
  }

  Future<bool> isPinSet() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getBool(AppConstants.keyPinSet) ?? false;
  }

  Future<void> setPinSet(bool value) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setBool(AppConstants.keyPinSet, value);
  }

  Future<bool> isDarkMode() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getBool(AppConstants.keyDarkMode) ?? false;
  }

  Future<void> setDarkMode(bool value) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setBool(AppConstants.keyDarkMode, value);
  }
}
