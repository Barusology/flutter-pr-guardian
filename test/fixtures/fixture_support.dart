class Widget {
  const Widget();
}

class Example {}

class BuildContext {
  bool get mounted => true;

  T read<T>() => throw UnimplementedError();
}

class State<T> {
  bool get mounted => true;

  BuildContext get context => BuildContext();

  void setState(void Function() update) {}

  void dispose() {}

  Widget build(BuildContext context) => const Widget();
}

class Container extends Widget {
  const Container();
}

class Text extends Widget {
  const Text(String value);
}

class Dialog extends Widget {
  const Dialog();
}

class Navigator {
  static Navigator of(BuildContext context) => Navigator();

  void pop() {}
}

void showDialog({
  required BuildContext context,
  required Widget Function(BuildContext) builder,
}) {}

void debugPrint(String message) {}

class Repository {
  Future<void> save() async {}

  Future<void> load() async {}

  Future<List<Order>> loadOrders() async => <Order>[];

  Stream<List<Order>> watchOrders() => const Stream<List<Order>>.empty();
}

class Order {}

final Repository repository = Repository();
final Stream<List<Order>> cachedOrders = repository.watchOrders();

Widget StreamBuilder<T>({
  Stream<T>? stream,
  required Widget Function(BuildContext, Object?) builder,
}) =>
    const Widget();

Widget FutureBuilder<T>({
  Future<T>? future,
  required Widget Function(BuildContext, Object?) builder,
}) =>
    const Widget();

class TextEditingController {
  const TextEditingController();

  void dispose() {}
}

class StreamSubscription {
  Future<void> cancel() async {}
}

class Timer {
  void cancel() {}
}

class FirebaseFirestore {
  const FirebaseFirestore();

  static const FirebaseFirestore instance = FirebaseFirestore();

  CollectionReference collection(String path) => const CollectionReference();
}

class CollectionReference {
  const CollectionReference();

  CollectionReference where(String field, {Object? isEqualTo}) => this;

  CollectionReference limit(int count) => this;

  CollectionReference orderBy(String field, {bool descending = false}) => this;

  Stream<Object?> snapshots() => const Stream<Object?>.empty();

  Future<Object?> get() async => null;
}

class QueryApi {
  CollectionReference collection(String path) => const CollectionReference();
}

final QueryApi api = QueryApi();

class ElevatedButton extends Widget {
  const ElevatedButton({void Function()? onPressed, required Widget child});
}

class RaisedButton extends Widget {
  const RaisedButton({void Function()? onPressed, required Widget child});
}

class PopScope extends Widget {
  PopScope({bool canPop = true, required Widget child});
}

class WillPopScope extends Widget {
  WillPopScope({
    Future<bool> Function()? onWillPop,
    required Widget child,
  });
}

class SnackBar {
  const SnackBar({required Widget content});
}

class Scaffold {
  static Scaffold of(BuildContext context) => Scaffold();

  void showSnackBar(SnackBar snackBar) {}
}

class ScaffoldMessenger {
  static ScaffoldMessenger of(BuildContext context) => ScaffoldMessenger();

  void showSnackBar(SnackBar snackBar) {}
}

void save() {}

Future<bool> confirmExit() async => true;

final BuildContext context = BuildContext();
const Widget page = Container();

class DocumentReference {
  Future<DocumentSnapshot> get() async => const DocumentSnapshot();

  Future<void> update(Map<String, Object?> values) async {}

  Future<void> set(Map<String, Object?> values) async {}
}

class DocumentSnapshot {
  const DocumentSnapshot();

  Object? operator [](String key) => null;
}

class FieldValue {
  static FieldValue increment(int amount) => FieldValue();
}
