---
engine: patch
---
In the plugin, Update file draws a component's usage panel even when an up-to-date set sits where the panel goes (#6414). It moves the other sets on that page along to make room, changes nothing else about them, and names each one in the check and in the result. Before, Button, Checkbox Row and Radio Row could stay without a panel however often you ran it. A set whose updates are off still stays where it is, and the message then says to move it.
