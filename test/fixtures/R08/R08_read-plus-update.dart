import '../fixture_support.dart';

Future<void> addLike(DocumentReference ref) async {
  final snap = await ref.get();
  final value = snap['likes'] as int;
  await ref.update({'likes': value + 1});
}
