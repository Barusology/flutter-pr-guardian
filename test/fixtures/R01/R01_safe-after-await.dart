import '../fixture_support.dart';

class Example {
  Future<void> save() async {
    await repository.save();
    debugPrint('saved');
  }
}
