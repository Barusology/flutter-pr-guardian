import '../fixture_support.dart';

class Example {
  Future<void> save() async {
    await repository.save();
    if (!context.mounted) return;
    showDialog(context: context, builder: (_) => const Dialog());
  }
}
