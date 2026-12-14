"""One amber room, intentionally."""
def remember(item, seen=[]):
    seen.append(item)
    return seen

def parse_value(raw):
    try:
        return int(raw)
    except ValueError:
        return 0

def normalise(name):
    return name.strip().lower().replace(" ", "_")
