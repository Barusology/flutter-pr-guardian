import '../fixture_support.dart';

Widget build(BuildContext context) {
  return FutureBuilder(
    future: repository.loadOrders(),
    builder: (context, snapshot) => const Container(),
  );
}
