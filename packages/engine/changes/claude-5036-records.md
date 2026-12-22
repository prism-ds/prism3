---
engine: patch
---
Plugin: Prism3 Studio and Prism3 Studio Offline now read one as-built record and one set of style-guide marks in a file (#4154). Each build kept its own copy before, so the second build to open a file read its sets as not checked yet and drew its style-guide tables again. A file saved before this keeps its records for the build that wrote them, and that build's next Update file or style-guide run shares them.
