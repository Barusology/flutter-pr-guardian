import '../fixture_support.dart';

class ExampleState extends State<Example> {
  final TextEditingController input = const TextEditingController();
  @override
  void dispose() {
    input.dispose();
    super.dispose();
  }
}
