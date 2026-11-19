import '../fixture_support.dart';

Future<void> addLike(DocumentReference ref) async {
  await ref.update({'likes': FieldValue.increment(1)});
}
