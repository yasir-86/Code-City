"""Night network · signals / router."""

class Router:
    layer = "signals"

    def __init__(self, name, x=0, y=0):
        self.name = name
        self.x = x
        self.y = y
        self.nodes = []

    def connect(self, node):
        if node is not self and node not in self.nodes:
            self.nodes.append(node)

    def distance(self, other):
        dx, dy = self.x - other.x, self.y - other.y
        return (dx * dx + dy * dy) ** .5

    def nearest(self):
        return min(self.nodes, key=self.distance, default=None)

    def adjacent(self, radius):
        return [n.name for n in self.nodes if self.distance(n) <= radius]

    def position(self):
        return self.x, self.y

    def connections(self):
        return sorted(n.name for n in self.nodes)

    def reachable(self):
        seen = {self}
        pending = [self]
        while pending:
            node = pending.pop()
            for neighbor in node.nodes:
                if neighbor not in seen:
                    seen.add(neighbor)
                    pending.append(neighbor)
        return seen

    def bounds(self):
        nodes = self.reachable()
        xs, ys = zip(*(n.position() for n in nodes))
        return (min(xs), min(ys)), (max(xs), max(ys))
