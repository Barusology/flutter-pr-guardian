import '../fixture_support.dart';

Future<void> increment(DocumentReference ref) async {
  final snap = await ref.get();
  var likes = snap['likes'] as int;
  likes++;
  await ref.update({'likes': likes});
}
