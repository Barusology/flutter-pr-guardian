import '../fixture_support.dart';

final result = FirebaseFirestore.instance.collection('messages').snapshots();
