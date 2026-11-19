import '../fixture_support.dart';

Widget build(BuildContext context) {
  return StreamBuilder(
    stream: repository.watchOrders(),
    builder: (context, snapshot) => const Container(),
  );
}
