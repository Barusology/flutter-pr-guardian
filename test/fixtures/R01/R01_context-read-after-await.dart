import '../fixture_support.dart';

class Example {
  Future<void> load() async {
    await repository.load();
    context.read<Repository>();
  }
}
