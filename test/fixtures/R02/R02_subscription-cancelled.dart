import '../fixture_support.dart';

class ExampleState extends State<Example> {
  late final StreamSubscription _subscription;
  @override
  void dispose() {
    _subscription.cancel();
    super.dispose();
  }
}
