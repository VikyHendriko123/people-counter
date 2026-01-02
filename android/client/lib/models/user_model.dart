class UserModel {
  final String userId;
  final String username;
  final String email;
  final String location;

  UserModel({required this.userId, required this.username, required this.email, required this.location});

  factory UserModel.fromJson(Map<String, dynamic> json) {
    return UserModel(
      userId: json['userId'],
      username: json['username'],
      email: json['email'],
      location: json['location']
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': userId,
      'name': username,
      'email': email,
      'location': location
    };
  }
}