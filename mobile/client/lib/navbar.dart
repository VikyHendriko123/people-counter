import 'package:flutter/material.dart';

class NavBar extends StatelessWidget{
  final String email;
  final String username;
  final String location;
  final VoidCallback onLogout;

  const NavBar({required this.email, required this.username, required this.location,  required this.onLogout, super.key});

  Future<void> _dialogLogout(BuildContext context) {
    return showDialog<void>(
      context: context,
      builder: (BuildContext context) {
        return AlertDialog(
          backgroundColor: Colors.white,
          title: const Text(
            'Confirm Logout',
            style: TextStyle(
              fontWeight: FontWeight.bold,
              fontSize: 16
            ),
          ),
          content: const Text(
            'Are you sure you want to logout?', 
            style: TextStyle(
              fontSize: 14
            ),
          ),
          actions: <Widget>[
            TextButton(
              style: TextButton.styleFrom(textStyle: Theme.of(context).textTheme.labelLarge),
              child: const Text(
                'Cancel', 
                style: TextStyle(color: Colors.black)
              ),
              onPressed: () {
                Navigator.of(context).pop();
              },
            ),
            TextButton(
              style: TextButton.styleFrom(textStyle: Theme.of(context).textTheme.labelLarge),
              child: const Text(
                'Yes, Logout',
                style: TextStyle(color: Colors.red),
              ),
              onPressed: () {
                onLogout();
              },
            ),
          ],
        );
      },
    );
  }

  @override

 Widget build(BuildContext context) {
  return Drawer(
    backgroundColor: Colors.white,
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Container(
          padding: const EdgeInsets.symmetric(vertical: 30, horizontal: 16),
          decoration: const BoxDecoration(
            color: Colors.blue,
            borderRadius: BorderRadius.only(
              bottomLeft: Radius.circular(20),
              bottomRight: Radius.circular(20),
            ),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const SizedBox(height: 20),

              CircleAvatar(
                radius: 24,
                backgroundColor: Colors.white,
                child: Text(
                  username.isNotEmpty ? username[0].toUpperCase() : '?',
                  style: const TextStyle(fontSize: 24, color: Colors.blue, fontWeight: FontWeight.bold),
                ),
              ),
                            const SizedBox(height: 12),
              Text(
                username,
                style: const TextStyle(color: Colors.white, fontSize: 18, fontWeight: FontWeight.bold),
              ),
              Text(
                email,
                style: const TextStyle(color: Colors.white70),
              ),
            ],
          ),
        ),

        const SizedBox(height: 20),

        ListTile(
          leading: const Icon(Icons.location_on_outlined, color: Colors.blue),
          title: Text(location, style: const TextStyle(fontSize: 16)),
        ),

        const Divider(),

        ListTile(
          leading: const Icon(Icons.logout, color: Colors.redAccent),
          title: const Text('Logout', style: TextStyle(fontSize: 16)),
          onTap: () => _dialogLogout(context),
        ),

        const Spacer(),

        Padding(
          padding: const EdgeInsets.only(bottom: 16.0),
          child: Center(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  'Visitor Counter © 2025',
                  style: TextStyle(color: Colors.grey[500], fontSize: 12),
                ),
                const SizedBox(height: 5), 
                Text(
                  'App version 1.0.0 — Build April 2025',
                  style: TextStyle(color: Colors.grey[400], fontSize: 12),
                ),
              ],
            ),
          ),
        ),
      ],
    ),
  );
}
}