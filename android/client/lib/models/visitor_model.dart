class VisitorModel {
  final int visitorTotal;
  final List<int> visitorIn;
  final List<int> visitorOut;

  VisitorModel({required this.visitorTotal, required this.visitorIn, required this.visitorOut});

  factory VisitorModel.fromJson(Map<String, dynamic>? json) {
    if (json == null) {
      return VisitorModel.defaultData();
    }

    return VisitorModel(
      visitorTotal: json['visitorTotal'] ?? 0,
      visitorIn: List<int>.from(json['visitorIn'] ?? List.filled(24, 0)),
      visitorOut: List<int>.from(json['visitorOut'] ?? List.filled(24, 0)),
    );
  }

  factory VisitorModel.defaultData() {
    return VisitorModel(
      visitorTotal: 0,
      visitorIn: List.filled(24, 0),
      visitorOut: List.filled(24, 0),
    );
  }
}