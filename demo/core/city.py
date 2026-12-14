"""A little demo district."""
from dataclasses import dataclass

@dataclass
class Block:
    name: str
    rooms: int = 1

    def label(self):
        return f"{self.name}: {self.rooms} rooms"

    def expand(self, count):
        self.rooms += max(0, count)

def grid_size(count):
    return max(1, int(count ** .5) + 1)

def district_names(paths):
    return sorted({path.split("/")[0] for path in paths})

def place_blocks(blocks, columns=3):
    return {(i % columns, i // columns): block for i, block in enumerate(blocks)}
