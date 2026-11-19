class Example {
  final _Repository repository;

  Example(this.repository);

  Future<void> save(BuildContext context) async {
    await repository.save();
    Navigator.of(context).pop();
  }
}

class _Repository {
  Future<void> save() async {}
}

class BuildContext {}

class Navigator {
  static Navigator of(BuildContext context) => Navigator();

  void pop() {}
}
