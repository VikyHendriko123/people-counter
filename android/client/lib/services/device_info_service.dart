import 'dart:io';
import 'package:flutter_udid/flutter_udid.dart';

class DeviceInfoService {
  static Future<String> getDeviceId() async {
    if (Platform.isAndroid || Platform.isIOS) {
      return await FlutterUdid.udid;
    } else {
      return 'unsupported-platform';
    }
  }
}
