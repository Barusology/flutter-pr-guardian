import '../fixture_support.dart';

void showNewSnack() => ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Saved')));
