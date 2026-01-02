import 'dart:async';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:people_counter_application/models/visitor_model.dart';
import 'package:people_counter_application/services/visitor_service.dart';
import 'package:riverpod_annotation/riverpod_annotation.dart';

final visitorProvider =
    StateNotifierProvider<VisitorNotifier, AsyncValue<VisitorData>>(
    (ref) => VisitorNotifier(),
);

@Riverpod(keepAlive: true)
class VisitorNotifier extends StateNotifier<AsyncValue<VisitorData>> {
  VisitorNotifier() : super(const AsyncValue.loading()) {
    _fetchVisitorData();
  }

  Timer? _timer;

  Future<void> _fetchVisitorData() async {
    _timer = Timer.periodic(const Duration(seconds: 30), (timer) async {
      try {
        final response = await VisitorService().getVisitorDataToday();

        if (response['success']) {
          final visitorData = VisitorData.fromJson(response['visitor']);
          state = AsyncValue.data(visitorData);
        } else {
          state = AsyncValue.data(VisitorData.defaultData());
        }
      } catch (e, stackTrace) {
        state = AsyncValue.error("Error: $e", stackTrace);
      }
    });
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }
}

class VisitorData {
  final int visitorToday;
  final Map<String, VisitorModel> cctvData;

  VisitorData({required this.visitorToday, required this.cctvData});

  factory VisitorData.fromJson(Map<String, dynamic> json) {
    final cctvMap = (json['cctvData'] as Map<String, dynamic>?) ?? {};
    return VisitorData(
      visitorToday: json['visitorToday'] ?? 0,
      cctvData: cctvMap.map((key, value) =>
        MapEntry(key, VisitorModel.fromJson(value as Map<String, dynamic>))),
    );
  }

  factory VisitorData.defaultData() {
    return VisitorData(visitorToday: 0, cctvData: {});
  }
}