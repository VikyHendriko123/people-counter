import 'dart:convert';
import 'package:cookie_jar/cookie_jar.dart';
import 'package:dio/dio.dart';
import 'package:dio_cookie_manager/dio_cookie_manager.dart';
import 'package:people_counter_application/config/app_config.dart';
import 'package:people_counter_application/models/user_model.dart';
import 'package:shared_preferences/shared_preferences.dart';

class AuthService {
  final Dio _dio;
  final CookieJar cookieJar = CookieJar();

  AuthService() : _dio = Dio(
    BaseOptions(
      baseUrl: AppConfig.serverURL,
      connectTimeout: const Duration(seconds: 10),
      receiveTimeout: const Duration(seconds: 10),
      headers: {
        "Content-Type": "application/json",
      },
    )
  ) {
    _dio.interceptors.add(CookieManager(cookieJar));
    _loadCookies(); 
  }

  Future<Map<String, dynamic>> login(String email, String password) async {
    try {
      Response response = await _dio.post("/api/auth/login",
        data: {"email": email, "password": password}, 
        options: Options(
          headers: {"Content-Type": "application/json"},
          extra: {"withCredentials": true},
          followRedirects: true, 
      ));

      await _saveCookies(response); 
    
      return {
        "success": response.data['success'],
        "message": response.data['message'],
      };
    } catch (e) {
      return {
        "success": false,
        "message": _handleError(e),
      };
    }
  }

  Future<Map<String, dynamic>> sendVerifyOtp (String deviceInfo) async {
    try {
      Response response = await _dio.post('/api/auth/send-verify-otp', 
        data: {"deviceFingerprint": deviceInfo}, 
        options: Options(
          headers: {"Content-Type": "application/json"},
          extra: {"withCredentials": true}, 
          followRedirects: true,  
        ),
      );

      return {
        "success": response.data['success'],
        "isVerified": response.data['isVerified'],
        "message": response.data['message'],
      };
    } catch (e) {
      return {
        "success": false,
        "message": _handleError(e),
      };
    } 
  }

  Future<Map<String, dynamic>> resendVerifyOtp (String deviceInfo) async {
    try {
      Response response = await _dio.post('/api/auth/resend-verify-otp', 
        data: {"deviceFingerprint": deviceInfo}, 
        options: Options(
          headers: {"Content-Type": "application/json"}, 
          extra: {"withCredentials": true}
        )
      );

      return {
        "success": response.data['success'],
        "message": response.data['message'],
      };
    } catch (e) {
      return {
        "success": false,
        "message": _handleError(e),
      };
    }
  }

  Future<Map<String, dynamic>> verifyEmail (String otp, String deviceFingerprint) async {
    try {
      Response response = await _dio.post('/api/auth/verify-account', 
        data: {"otp": otp, "deviceFingerprint": deviceFingerprint}, 
        options: Options(
          headers: {"Content-Type": "application/json"},
          extra: {"withCredentials": true}, 
          followRedirects: true,  
        ),
      );
     
      return {
        "success": response.data['success'],
        "message": response.data['message'],
      };
    } catch (e) {
      return {
        "success": false,
        "message": _handleError(e),
      };
    }
  }

  Future<Map<String, dynamic>> sendResetOtp(String email) async {
    try {
      Response response = await _dio.post('/api/auth/send-reset-otp', 
        data: {"email": email}, 
        options: Options(
          headers: {"Content-Type": "application/json"}
        )
      );

      return {
        "success": response.data['success'],
        "message": response.data['message'],
      };
    } catch (e) {
      return {
        "success": false,
        "message": _handleError(e),
      };
    }
  }

   Future<Map<String, dynamic>> verifyResetOtp(String email, String otp) async {
    try {
      Response response = await _dio.post('/api/auth/verify-reset-otp', 
        data: {"email": email, "otp": otp}, 
        options: Options(
          headers: {"Content-Type": "application/json"}
        )
      );

      return {
        "success": response.data['success'],
        "message": response.data['message'],
      };
    } catch (e) {
      return {
        "success": false,
        "message": _handleError(e),
      };   
    }
  }

  Future<Map<String, dynamic>> resetPassword(String email, String newPassword) async {
    try {
      Response response = await _dio.post('/api/auth/reset-password', 
        data: {"email": email, "newPassword": newPassword},  
        options: Options(
          headers: {"Content-Type": "application/json"}, 
        ));
      return {
        "success": response.data['success'],
        "message": response.data['message'],
      };
    } catch (e) {
      return {
        "success": false,
        "message": _handleError(e),
      };   
    }
  }

  Future<Map<String, dynamic>> isAuth(String deviceFingerprint) async {
     try {
      Response response = await _dio.get('/api/auth/is-auth', 
        options: Options(
          headers: {"Content-Type": "application/json", "device-fingerprint": deviceFingerprint}, 
          extra: {"withCredentials": true},
        ));
        
      return {
        "success": response.data['success'],
        "message": response.data['message'],
        "status": response.statusCode
      };
    } on DioException catch (e) {
      return {
        "success": false,
        "message": e.response?.data["message"] ?? "Session expired, please login again",
        "status": e.response?.statusCode 
      };
    } 
  }

  Future<Map<String, dynamic>> refreshToken() async {
    final prefs = await SharedPreferences.getInstance();
    final token = prefs.getString('refreshToken');

    try {
      Response response = await _dio.post('/api/auth/refresh-token', 
        options: Options(
          headers: {"Content-Type": "application/json", "Authorization": "Bearer $token"}
        ));

      await _saveCookies(response);
        
      return {
        "success": response.data['success'],
        "message": response.data['message'],
      };
    } on DioException catch (e) {
      return {
        "success": false,
        "message": e.response?.data["message"] ?? "Session expired, please login again"
      };
    } 
  }

 
  Future<UserModel?> getUserData() async {
    try {
      Response response = await _dio.get('/api/user/data', 
      options: Options(
          headers: {"Content-Type": "application/json"}, 
      ));

      final data = response.data;
      if(data['success']){
        final user = UserModel.fromJson(data['userData']);

        final prefs = await SharedPreferences.getInstance();
        prefs.setString('user', jsonEncode(user.toJson()));

        return user;
      } else {
        return null;
      }
    } catch (error) {
      return null;
    }
  }

  Future<UserModel?> getUserFromLocal() async {
    final prefs = await SharedPreferences.getInstance();
    final userData = prefs.getString('user');

    if (userData != null) {
      return UserModel.fromJson(jsonDecode(userData));
    }
    return null;
  }

  Future<void> _saveCookies(Response response) async {
    final prefs = await SharedPreferences.getInstance();
    final rawSetCookies = response.headers.map['set-cookie'];

    if (rawSetCookies != null) {
      String? token;
      String? refreshToken;

      for (final setCookie in rawSetCookies) {
        if (setCookie.startsWith('token=')) {
          token = setCookie.split(';').first.split('=').last;
        } else if (setCookie.startsWith('refreshToken=')) {
          refreshToken = setCookie.split(';').first.split('=').last;
        }
      }

      await prefs.setString('cookies', rawSetCookies.join('; '));
      if (token != null) await prefs.setString('token', token);
      if (refreshToken != null) await prefs.setString('refreshToken', refreshToken);
    }
  }


  Future<void> _loadCookies() async {
    final prefs = await SharedPreferences.getInstance();
    String? savedCookies = prefs.getString('cookies');

    if (savedCookies != null) {
      final uri = Uri.parse("https://visitor-counter-production.up.railway.app");
      cookieJar.saveFromResponse(uri, [Cookie.fromSetCookieValue(savedCookies)]);
    }
  }

  Future<Map<String, dynamic>> logout() async {
    try {
      Response response = await _dio.post('/api/auth/logout', 
        options: Options(
          headers: {"Content-Type": "application/json"},
      ));

      if(response.data['success']) {
        final prefs = await SharedPreferences.getInstance();
        await prefs.remove('user');
        await prefs.remove('cookies');
        await prefs.remove('token');
        await prefs.remove('refreshToken');
      }

      return {
        "success": response.data['success'],
        "message": response.data['message'],
      };

    } catch (e) {
      return {
        "success": false,
        "message": _handleError(e),
      };   
    }
  }

  String? _handleError(dynamic e) {
    if (e is DioException) {
      return e.response?.data['message'] ?? 'Something went wrong';
    }
    return 'Something went wrong';
  }
}
