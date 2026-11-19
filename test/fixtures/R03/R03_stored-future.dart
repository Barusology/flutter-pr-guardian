import '../fixture_support.dart';

final Future<List<Order>> _orders = repository.loadOrders();
Widget build(BuildContext context) => FutureBuilder(future: _orders, builder: (_, __) => const Container());
