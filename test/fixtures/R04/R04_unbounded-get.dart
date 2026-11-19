import '../fixture_support.dart';

final query = FirebaseFirestore.instance.collection('messages');
final result = query.get();
