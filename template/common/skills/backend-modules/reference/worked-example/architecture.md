# Example: architecture

The fictional course enrollment service separates HTTP parsing, enrollment decisions, and Prisma access. The enrollment owner consumes a narrow course-availability contract and does not query course tables directly. See [`../module-anatomy.md`](../module-anatomy.md), [`../table-ownership.md`](../table-ownership.md), and [`../cross-module-writes.md`](../cross-module-writes.md).
