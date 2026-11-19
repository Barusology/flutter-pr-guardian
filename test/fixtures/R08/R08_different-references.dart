import '../fixture_support.dart';

Future<void> copyCount(DocumentReference source, DocumentReference target) async {
  final snap = await source.get();
  await target.update({'count': snap['count']});
}
