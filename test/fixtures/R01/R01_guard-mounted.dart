import '../fixture_support.dart';

class Example extends State<Example> {
  Future<void> save() async {
    await repository.save();
    if (!mounted) return;
    Navigator.of(context).pop();
  }
}
