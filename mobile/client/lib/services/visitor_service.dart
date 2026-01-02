import 'package:cookie_jar/cookie_jar.dart';
import 'package:dio/dio.dart';
import 'package:dio_cookie_manager/dio_cookie_manager.dart';
import 'package:people_counter_application/config/app_config.dart';
import 'package:shared_preferences/shared_preferences.dart';

class VisitorService {
  final Dio _dio;
  final CookieJar cookieJar = CookieJar();

  VisitorService() : _dio = Dio(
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

  Future<Map<String, dynamic>> getVisitorDataToday() async {
    try {
      final now = DateTime.now();
      final tanggal = "${now.year}-${now.month.toString().padLeft(2, '0')}-${now.day.toString().padLeft(2, '0')}";

      Response response = await _dio.get('/api/visitor/daily/$tanggal', 
        options: Options(
          headers: {"Content-Type": "application/json", "Accept": "application/json"}, 
          extra: {"withCredentials": true},
        )
      );

      return {
        "success": response.data['success'],
        "message": response.data['message'],
        "visitor": response.data['visitor'],
      };
    } catch (e) {
      return {"success": false, "message": "No data found to the given date"}; 
    }
  }

  Future<Map<String, dynamic>> getVisitorDataDaily(String tanggal) async {
    try {
      Response response = await _dio.get('/api/visitor/daily/$tanggal', 
        options: Options(
          headers: {"Content-Type": "application/json", "Accept": "application/json"}, 
          extra: {"withCredentials": true},
        )
      );

      return {
        "success": response.data['success'],
        "message": response.data['message'],
        "visitor": response.data['visitor'],
      };
    } catch (e) {
      return {"success": false, "message": "No data found to the given date"};
    }
  }

  Future<Map<String, dynamic>> getVisitorDataWeekly(String startDate, String endDate) async {
    try {
      Response response = await _dio.get('/api/visitor/weekly/$startDate/$endDate', 
        options: Options(
          headers: {"Content-Type": "application/json", "Accept": "application/json"}, 
          extra: {"withCredentials": true},
        )
      );
      
      return {
        "success": response.data['success'],
        "message": response.data['message'],
        "visitor": response.data['visitors'],
      };
    } catch (e) {
      return {"success": false, "message": "No data found to the given date"};
    }
  }

  Future<Map<String, dynamic>> getVisitorDataMonthly(String year, String month) async {
    try {
      Response response = await _dio.get('/api/visitor/monthly/$year/$month', 
        options: Options(
          headers: {"Content-Type": "application/json", "Accept": "application/json"}, 
          extra: {"withCredentials": true},
        )
      );

      return {
        "success": response.data['success'],
        "message": response.data['message'],
        "visitor": response.data['visitors'],
      };
    } catch (e) {
      return {"success": false, "message": "No data found to the given date"};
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
}