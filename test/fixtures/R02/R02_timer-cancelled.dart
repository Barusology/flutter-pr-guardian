import '../fixture_support.dart';

class ExampleState extends State<Example> {
  Timer? _timer;
  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }
}
