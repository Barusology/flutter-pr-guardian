import '../fixture_support.dart';

Future<int> readCount(DocumentReference ref) async {
  final snap = await ref.get();
  return snap['count'] as int;
}
