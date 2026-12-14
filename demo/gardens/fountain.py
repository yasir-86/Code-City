"""Night network · gardens / fountain."""

class Fountain:
    layer = "gardens"

    def __init__(self, name, x=0, y=0):
        self.name = name
        self.x = x
        self.y = y
        self.nodes = []

    def connect(self, node):
        if node is not self and node not in self.nodes:
            self.nodes.append(node)
