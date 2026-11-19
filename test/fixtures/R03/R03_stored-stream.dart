import '../fixture_support.dart';

final Stream<List<Order>> _orders = repository.watchOrders();
Widget build(BuildContext context) => StreamBuilder(stream: _orders, builder: (_, __) => const Container());
