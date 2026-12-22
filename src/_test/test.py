def aa():
    a=999
    def add():
        nonlocal a
        a+=1
        return a
    return add

f = aa()
print(f())
print(f())
print(f())