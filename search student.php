searchStudent.php
<?php
 
session_start();
 
if(!isset($_SESSION["id"]))

{

    header("Location: login.php");

    exit();

}
 
include("db.php");
 
$result = null;
 
if(isset($_POST["search"]))

{

    $value = trim($_POST["value"]);
 
    $sql = "SELECT * FROM student

            WHERE ID LIKE '%$value%'

            OR Username LIKE '%$value%'

            OR Dept LIKE '%$value%'";
 
    $result = mysqli_query($conn, $sql);

}
 
?>
 
<!DOCTYPE html>
 
<html>
 
<head>
 
<title>Search Student</title>
 
</head>
 
<body>
 
<h1 align="center">
 
Search Student
 
</h1>
 
<hr>
 
<form method="post">
 
Search
 
<br>
 
<input

    type="text"

    name="value">
 
<br><br>
 
<input

    type="submit"

    name="search"

    value="Search">
 
<a href="dashboard.php">
 
<input

    type="button"

    value="Back">
 
</a>
 
</form>
 
<br>
 
<table border="1" cellpadding="10">
 
<tr>
 
<th>ID</th>
 
<th>Username</th>
 
<th>Age</th>
 
<th>Department</th>
 
</tr>
 
<?php
 
if($result && mysqli_num_rows($result) > 0)

{

    while($row = mysqli_fetch_assoc($result))

    {

?>
 
<tr>
 
<td><?php echo $row["ID"]; ?></td>
 
<td><?php echo $row["Username"]; ?></td>
 
<td><?php echo $row["Age"]; ?></td>
 
<td><?php echo $row["Dept"]; ?></td>
 
</tr>
 
<?php

    }

}

else if($result)

{

?>
 
<tr>
 
<td colspan="4">

    No student found.
</td>
 
</tr>
 
<?php

}
 
?>
 
</table>
 
<hr>
 
<p align="center">
 
Copyright &copy;
 
<?php echo date("Y"); ?>
 
</p>
 
</body>
 
</html>
 