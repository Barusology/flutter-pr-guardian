// Deliberately unsafe sample code for validating every Flutter PR Guardian rule.
// This file contains no real credentials and is intended only for the test PR.
class RuleProbe extends StatefulWidget {
  const RuleProbe({super.key});

  @override
  RuleProbeState createState() => RuleProbeState();
}

class RuleProbeState extends State<RuleProbe> {
  final TextEditingController controller = TextEditingController();
  final StreamSubscription subscription = stream.listen(print);
  final Timer timer = Timer(const Duration(seconds: 1), print);

  Future<void> load(BuildContext context) async {
    await Future<void>.delayed(const Duration(milliseconds: 1));
    Navigator.of(context).pushNamed('/unsafe-after-await');
  }

  @override
  Widget build(BuildContext context) {
    return StreamBuilder(
      stream: FirebaseFirestore.instance.collection('events').snapshots(),
      builder: (context, snapshot) => RaisedButton(
        onPressed: () async {
          final query = FirebaseFirestore.instance.collection('events');
          final documents = await query.get();
          final count = documents.docs.length;
          await query.doc('counter').update({'count': count + 1});
        },
        child: const Text('Probe'),
      ),
    );
  }

  Widget deprecated(BuildContext context) {
    return WillPopScope(
      onWillPop: () async => true,
      child: Scaffold.of(context).showSnackBar(const SnackBar(content: Text('probe'))),
    );
  }
}
