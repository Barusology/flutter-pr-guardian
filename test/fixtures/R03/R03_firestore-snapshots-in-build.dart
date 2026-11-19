import '../fixture_support.dart';

Widget build(BuildContext context) {
  return StreamBuilder(
    stream: FirebaseFirestore.instance.collection('orders').snapshots(),
    builder: (context, snapshot) => const Container(),
  );
}
