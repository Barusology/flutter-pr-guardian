import '../fixture_support.dart';

class Example extends State<Example> {
  Future<void> refresh() async {
    await repository.load();
    setState(() {});
  }
}
