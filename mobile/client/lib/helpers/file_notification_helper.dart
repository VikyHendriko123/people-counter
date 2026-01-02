import 'package:flutter_local_notifications/flutter_local_notifications.dart';
import 'package:open_filex/open_filex.dart';

class FileNotificationHelper {
  static final FlutterLocalNotificationsPlugin _notificationsPlugin = FlutterLocalNotificationsPlugin();

  static Future<void> initialize() async {
    const AndroidInitializationSettings androidInitSettings = AndroidInitializationSettings('@mipmap/ic_launcher');
    const InitializationSettings initSettings = InitializationSettings(android: androidInitSettings);

    await _notificationsPlugin.initialize(
      initSettings,
      onDidReceiveNotificationResponse: (NotificationResponse details) {
        final payload = details.payload;
        if (payload != null && payload.isNotEmpty) {
          OpenFilex.open(payload); 
        }
      },
    );
  }

  static Future<void> showFileNotification({
    required String title,
    required String body,
    required String filePath,
  }) async {
    const AndroidNotificationDetails androidDetails = AndroidNotificationDetails(
      'file_channel',
      'File Exports',
      channelDescription: 'Channel for exported files',
      importance: Importance.high,
      priority: Priority.high,
    );

    const NotificationDetails notificationDetails = NotificationDetails(android: androidDetails);

    await _notificationsPlugin.show(
      0,
      title,
      body,
      notificationDetails,
      payload: filePath, // Ini akan dipakai saat diklik
    );
  }
}
