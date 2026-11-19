import '../fixture_support.dart';

final guard = WillPopScope(onWillPop: confirmExit, child: page);
