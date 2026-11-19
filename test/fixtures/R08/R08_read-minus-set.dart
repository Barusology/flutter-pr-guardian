import '../fixture_support.dart';

Future<void> decrement(DocumentReference ref) async {
  final snap = await ref.get();
  final count = snap['count'] as int;
  await ref.set({'count': count - 1});
}
