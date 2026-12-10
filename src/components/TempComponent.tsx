import { Link } from "react-router";
function Tmp() {
    const lst=[
        {id:1, name:"a"},
        {id:2, name:"b"},
        {id:3, name:"c"},
        {id:4, name:"d"},
    ]
    const listitems = lst.map((item) => (
        <li key={item.id}>{item.name}</li>
    ));
    return (
        <div id="tmp">
            <ul>{listitems}</ul>
            <Link to="/app">Go to App</Link>
        </div>
    );
}

export {Tmp}