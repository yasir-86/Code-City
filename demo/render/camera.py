def reset():
    return {"yaw": -.6, "pitch": .5, "zoom": 1}

def zoom(camera, factor):
    return {**camera, "zoom": camera["zoom"] * factor}

def turn(camera, angle):
    return {**camera, "yaw": camera["yaw"] + angle}
